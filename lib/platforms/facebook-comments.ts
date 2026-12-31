// Roman Urdu comments ke sath Facebook Pages comments management module
import { decrypt } from '../oauth/crypto';

export interface FBComment {
  id: string;
  message: string;
  from?: {
    name: string;
    id: string;
  };
  createdTime: string;
  platformPostId: string;
}

/**
 * Facebook Page access token ka use kar ke feed aur posts se fresh comments fetch karta hai.
 * Identity preservation ke liye page token lazmi hai taake reply page khud kare.
 */
export async function fetchFacebookComments(
  pageId: string,
  pageAccessToken: string,
  sinceDate?: Date
): Promise<FBComment[]> {
  const apiVersion = process.env.META_API_VERSION || 'v27.0';
  const commentsList: FBComment[] = [];

  try {
    // pageId aur pageAccessToken check karein
    if (!pageId || !pageAccessToken) {
      console.warn('[FB Comments ERROR] Facebook Page ID ya Page Token missing hai.');
      return [];
    }

    console.log(`[FB Comments] ${pageId} ke liye comments fetch ho rahe hain. Since date:`, sinceDate);
    
    // API URL banayein feed fetch karne ke liye
    let feedUrl = `https://graph.facebook.com/${apiVersion}/${pageId}/feed?fields=id,comments{id,message,from,created_time}&limit=50&access_token=${pageAccessToken}`;
    if (sinceDate) {
      const unixTimestamp = Math.floor(sinceDate.getTime() / 1000);
      feedUrl += `&since=${unixTimestamp}`;
    }

    const feedRes = await fetch(feedUrl);
    
    if (feedRes.ok) {
      const feedData = await feedRes.json();
      const posts = feedData.data || [];
      for (const post of posts) {
        const postComments = post.comments?.data || [];
        for (const c of postComments) {
          commentsList.push({
            id: c.id,
            message: c.message || '',
            from: c.from ? { name: c.from.name, id: c.from.id } : undefined,
            createdTime: c.created_time,
            platformPostId: post.id,
          });
        }
      }
    } else {
      const errText = await feedRes.text();
      console.error(`[FB Comments ERROR] Feed fetch nahi ho saki:`, errText);
    }

    // Videos/Reels se bhi comments nikalte hain
    let videoUrl = `https://graph.facebook.com/${apiVersion}/${pageId}/videos?fields=id,comments{id,message,from,created_time}&limit=50&access_token=${pageAccessToken}`;
    if (sinceDate) {
      const unixTimestamp = Math.floor(sinceDate.getTime() / 1000);
      videoUrl += `&since=${unixTimestamp}`;
    }

    const videoRes = await fetch(videoUrl);

    if (videoRes.ok) {
      const videoData = await videoRes.json();
      const videos = videoData.data || [];
      for (const vid of videos) {
        const vidComments = vid.comments?.data || [];
        for (const c of vidComments) {
          // No duplicate values
          if (!commentsList.some(item => item.id === c.id)) {
            commentsList.push({
              id: c.id,
              message: c.message || '',
              from: c.from ? { name: c.from.name, id: c.from.id } : undefined,
              createdTime: c.created_time,
              platformPostId: vid.id,
            });
          }
        }
      }
    } else {
      const errText = await videoRes.text();
      console.warn(`[FB Comments Warning] Videos feed fetch nahi ho saki:`, errText);
    }

  } catch (err) {
    console.error(`[FB Comments EXCEPTION] Facebook comments fetching ke dauran khata:`, err);
  }

  return commentsList;
}

/**
 * Facebook Page ke kisi comment par automatic reply post karne ke liye endpoint hit karta hai.
 * POST /{comment-id}/comments endpoint ka use kiya gaya hai.
 * Page Token ka use lazmi hai taake identity preserve rahe aur reply khud Page ke profile se jaye.
 */
export async function replyToFacebookComment(
  commentId: string,
  message: string,
  pageAccessToken: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    if (!commentId || !message || !pageAccessToken) {
      return { success: false, error: 'Missing parameters: ID, Message ya Token missing hai.' };
    }

    const apiVersion = process.env.META_API_VERSION || 'v27.0';
    const endpoint = `https://graph.facebook.com/${apiVersion}/${commentId}/comments`;

    console.log(`[FB Reply POST] Comment ${commentId} par reply ja raha hai: "${message.substring(0, 40)}..."`);
    
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message,
        access_token: pageAccessToken,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[FB API Reply Rejected] Graph API rejected post:`, errText);
      return { success: false, error: errText };
    }

    const resData = await res.json();
    return { success: true, id: resData.id };
  } catch (err: any) {
    console.error(`[FB Reply EXCEPTION] Reply post karte hue error:`, err);
    return { success: false, error: err.message || 'Unexpected FB reply exception' };
  }
}
