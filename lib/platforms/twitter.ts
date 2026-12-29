export interface TwitterPublishResult {
  success: boolean;
  platformPostId?: string;
  error?: string;
}

/**
 * Publishes a tweet to Twitter/X using OAuth 2.0 User Context.
 * Uses Twitter API v2 Post Tweet endpoint.
 */
export async function publishTweet(
  accessToken: string,
  content: string,
  mediaUrl?: string
): Promise<TwitterPublishResult> {
  if (!accessToken) {
    return { success: false, error: 'Access token is required to publish.' };
  }

  try {
    const response = await fetch('https://api.twitter.com/2/tweets', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: content,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        error: `Twitter API error (Status ${response.status}): ${errorText}`,
      };
    }

    const data = await response.json() as {
      data?: {
        id: string;
        text: string;
      };
    };

    if (data?.data?.id) {
      return {
        success: true,
        platformPostId: data.data.id,
      };
    }

    return {
      success: false,
      error: 'Malformed response returned by Twitter/X API.',
    };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Failed to connect with Twitter API: ${errorMsg}`,
    };
  }
}
