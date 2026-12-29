import { NextResponse } from 'next/server';
import ImageKit from 'imagekit';

export async function GET() {
  try {
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

    const missingVars: string[] = [];
    if (!publicKey) missingVars.push('IMAGEKIT_PUBLIC_KEY');
    if (!privateKey) missingVars.push('IMAGEKIT_PRIVATE_KEY');
    if (!urlEndpoint) missingVars.push('IMAGEKIT_URL_ENDPOINT');

    if (missingVars.length > 0) {
      console.error('[ImageKit Auth API] Missing environment variables:', missingVars.join(', '));
      return NextResponse.json(
        {
          success: false,
          error: `ImageKit configuration is incomplete. Missing environment variable(s): ${missingVars.join(', ')}`
        },
        { status: 500 }
      );
    }

    const imagekit = new ImageKit({
      publicKey: publicKey as string,
      privateKey: privateKey as string,
      urlEndpoint: urlEndpoint as string,
    });

    const authenticationParameters = imagekit.getAuthenticationParameters();

    return NextResponse.json(
      {
        token: authenticationParameters.token,
        signature: authenticationParameters.signature,
        expire: authenticationParameters.expire,
        publicKey,
        urlEndpoint,
      },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (err: any) {
    console.error('[ImageKit Auth API Exception]:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed to generate ImageKit authentication tokens.'
      },
      { status: 500 }
    );
  }
}
