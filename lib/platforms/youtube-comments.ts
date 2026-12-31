// Roman Urdu comments ke sath YouTube comments management helper module
export interface YTComment {
  id: string;
  message: string;
  authorName: string;
  createdTime: string;
  platformPostId: string;
}

/**
 * YouTube Channel ke comments fetch karne ke liye commentThreads API ka use karta hai.
 * OAuth user access token use hota hai authorization header mein.
 */
export async function fetchYouTubeComments(
  channelId: string,
  accessToken: string,
  sinceDate?: Date
): Promise<YTComment[]> {
  const commentsMap = new Map<string, YTComment>();

  try {
    if (!channelId || !accessToken) {
      console.warn('[YouTube Comments ERROR] YouTube Channel ID ya access token missing hai.');
      return [];
    }

    // Method A: allThreadsRelatedToChannelId se pure channel ke threads ek sath fetch karte hain
    console.log(`[YouTube Comments] [Method A] Fetching threads for channel ${channelId}...`);
    try {
      const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&allThreadsRelatedToChannelId=${channelId}&maxResults=100`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json'
        }
      });

      if (res.ok) {
        const data = await res.json();
        const items = data.items || [];
        console.log(`[YouTube Comments] [Method A] Found ${items.length} threads.`);

        for (const item of items) {
          const topComment = item.snippet?.topLevelComment;
          if (topComment) {
            const snippet = topComment.snippet;
            const commentTimeStr = snippet?.publishedAt;
            const commentTime = commentTimeStr ? new Date(commentTimeStr) : new Date();

            if (sinceDate && commentTime.getTime() < sinceDate.getTime()) {
              continue;
            }

            const id = topComment.id;
            commentsMap.set(id, {
              id,
              message: snippet?.textOriginal || snippet?.textDisplay || '',
              authorName: snippet?.authorDisplayName || 'Anonymous User',
              createdTime: commentTime.toISOString(),
              platformPostId: item.snippet?.videoId || '',
            });
          }
        }
      } else {
        const errText = await res.text();
        console.warn(`[YouTube Comments WARNING] Method A (allThreadsForChannelId) returned error: ${errText}`);
      }
    } catch (methodAErr) {
      console.error('[YouTube Comments EXCEPTION] Method A mein error:', methodAErr);
    }

    // Method B: Uploads Playlist (UU...) se latest 10 videos/shorts fetch karke unke comments analyze karna
    // Taake videos, shorts, and specific uploads par auto-reply 100% guarantee aur accurate working ho!
    console.log(`[YouTube Comments] [Method B] Fetching latest uploaded videos & shorts via UU uploads playlist...`);
    try {
      let uploadsPlaylistId = channelId;
      if (channelId.startsWith('UC')) {
        uploadsPlaylistId = 'UU' + channelId.substring(2);
      } else if (channelId.length > 2) {
        uploadsPlaylistId = 'UU' + channelId.substring(2);
      }

      const playlistItemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=10`;
      const playlistRes = await fetch(playlistItemsUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json'
        }
      });

      if (playlistRes.ok) {
        const playlistData = await playlistRes.json();
        const playlistItems = playlistData.items || [];
        console.log(`[YouTube Comments] [Method B] Found ${playlistItems.length} recent uploads/videos/shorts.`);

        for (const videoItem of playlistItems) {
          const videoId = videoItem.snippet?.resourceId?.videoId;
          if (!videoId) continue;

          console.log(`[YouTube Comments] [Method B] Fetching comment threads for video/short: ${videoId}`);
          try {
            const commentsUrl = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=30`;
            const commentsRes = await fetch(commentsUrl, {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/json'
              }
            });

            if (commentsRes.ok) {
              const commData = await commentsRes.json();
              const threads = commData.items || [];
              for (const thread of threads) {
                const topComment = thread.snippet?.topLevelComment;
                if (topComment) {
                  const snippet = topComment.snippet;
                  const commentTimeStr = snippet?.publishedAt;
                  const commentTime = commentTimeStr ? new Date(commentTimeStr) : new Date();

                  if (sinceDate && commentTime.getTime() < sinceDate.getTime()) {
                    continue;
                  }

                  const id = topComment.id;
                  // If not already in details, or platformPostId is empty, add it
                  if (!commentsMap.has(id)) {
                    commentsMap.set(id, {
                      id,
                      message: snippet?.textOriginal || snippet?.textDisplay || '',
                      authorName: snippet?.authorDisplayName || 'Anonymous User',
                      createdTime: commentTime.toISOString(),
                      platformPostId: videoId,
                    });
                  }
                }
              }
            } else {
              const errText = await commentsRes.text();
              console.warn(`[YouTube Comments WARNING] Failed comments for video ${videoId}: ${errText}`);
            }
          } catch (vidCommentErr) {
            console.error(`[YouTube Comments EXCEPTION] Video ${videoId} ke comments loop mein:`, vidCommentErr);
          }
        }
      } else {
        const errText = await playlistRes.text();
        console.warn(`[YouTube Comments WARNING] Method B (uploads playlist) returned error: ${errText}`);
      }
    } catch (methodBErr) {
      console.error('[YouTube Comments EXCEPTION] Method B mein error:', methodBErr);
    }

  } catch (err) {
    console.error(`[YouTube Comments EXCEPTION] YouTube se comment fetch karne mein error:`, err);
  }

  const finalCommentsList = Array.from(commentsMap.values());
  console.log(`[YouTube Comments Log] Total compiled, unique comments fetched: ${finalCommentsList.length}`);
  return finalCommentsList;
}

/**
 * Kisi existing YouTube comment thread par reply post karne ke liye comments.insert API call karta hai.
 * parentId parameter request entity ke snippet mein post hoti hai.
 * Identity preserve rehti hai kyunke authorization token channel owner ka use hota hai.
 */
export async function replyToYouTubeComment(
  commentId: string,
  message: string,
  accessToken: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    if (!commentId || !message || !accessToken) {
      return { success: false, error: 'Parameters missing hain: Comment ID, Message ya Token missing.' };
    }

    const url = 'https://www.googleapis.com/youtube/v3/comments?part=snippet';
    console.log(`[YouTube Reply POST] Target ${commentId} par reply ja raha hai: "${message.substring(0, 40)}..."`);
    
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        snippet: {
          parentId: commentId,
          textOriginal: message
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[YouTube API Reply Rejected] Google YouTube API has rejected post:`, errText);
      return { success: false, error: errText };
    }

    const resData = await res.json();
    return { success: true, id: resData.id };
  } catch (err: any) {
    console.error(`[YouTube Reply EXCEPTION] YouTube par reply post karte hue exception:`, err);
    return { success: false, error: err.message || 'Unexpected YouTube reply exception' };
  }
}
