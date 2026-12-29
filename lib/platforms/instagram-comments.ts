// Roman Urdu comments ke sath Instagram comments management helper module
export interface IGComment {
  id: string;
  message: string;
  username: string;
  createdTime: string;
  platformPostId: string;
}

/**
 * Instagram Business Account ke media posts se comments fetch karta hai.
 * Graph API ke `/{media-id}/comments` ya user's media connection ke zariye.
 */
export async function fetchInstagramComments(
  igUserId: string,
  accessToken: string,
  sinceDate?: Date
): Promise<IGComment[]> {
  const apiVersion = process.env.META_API_VERSION || 'v25.0';
  const commentsList: IGComment[] = [];

  try {
    if (!igUserId || !accessToken) {
      console.warn('[IG Comments ERROR] Instagram User ID ya access token missing hai.');
      return [];
    }

    console.log(`[IG Comments] Media objects fetching ho rahi hai ID ${igUserId} ke liye...`);
    
    // IG Business account ke media fetch karenge aur sath comments
    const mediaUrl = `https://graph.facebook.com/${apiVersion}/${igUserId}/media?fields=id,media_type,comments{id,text,username,timestamp}&limit=30&access_token=${accessToken}`;
    const res = await fetch(mediaUrl);

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[IG Comments ERROR] Media fetch nakam raha:`, errText);
      return [];
    }

    const data = await res.json();
    const mediaItems = data.data || [];

    for (const item of mediaItems) {
      const mediaComments = item.comments?.data || [];
      for (const c of mediaComments) {
        const commentTime = new Date(c.timestamp);
        
        // Agar sinceDate passed hai toh check karein ke comment naya hai ya nahi
        if (sinceDate && commentTime.getTime() < sinceDate.getTime()) {
          continue;
        }

        commentsList.push({
          id: c.id,
          message: c.text || '',
          username: c.username || 'anonymous',
          createdTime: c.timestamp,
          platformPostId: item.id,
        });
      }
    }
  } catch (err) {
    console.error(`[IG Comments EXCEPTION] Comments fetch karte hue exception occur hui:`, err);
  }

  return commentsList;
}

/**
 * Kisi specific Instagram comment par reply send karne ke liye API call.
 * Endpoint use hota hai: POST /{comment-id}/replies
 * Identity preserve rehti hai kyunke Instagram Business profile khud response post karti hai.
 */
export async function replyToInstagramComment(
  commentId: string,
  message: string,
  accessToken: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    if (!commentId || !message || !accessToken) {
      return { success: false, error: 'Parameters missing hain: Comment ID, Message ya Token nahi mila.' };
    }

    const apiVersion = process.env.META_API_VERSION || 'v25.0';
    const endpoint = `https://graph.facebook.com/${apiVersion}/${commentId}/replies`;

    console.log(`[IG Reply POST] IG Comment ${commentId} par reply post ho raha hai: "${message.substring(0, 45)}..."`);
    
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message,
        access_token: accessToken,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[IG API Reply Rejected] Instagram Graph API ne reply reject kiya:`, errText);
      return { success: false, error: errText };
    }

    const resData = await res.json();
    return { success: true, id: resData.id };
  } catch (err: any) {
    console.error(`[IG Reply EXCEPTION] IG pe reply post karte waqt fatal error:`, err);
    return { success: false, error: err.message || 'Unexpected IG reply exception' };
  }
}
