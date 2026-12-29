import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY 
  ? crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY).digest() 
  : Buffer.from('f3c1bde5c2a106f36984e123456789ab0123456789abcdef0123456789abcdef', 'hex'); // 32 bytes key

const IV_LENGTH = 16; // For AES, this is always 16 bytes

export function encrypt(text: string): string {
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    // Format: iv_hex:encrypted_hex
    return iv.toString('hex') + ':' + encrypted.toString('hex');
  } catch (err) {
    // Graceful fallback for dev environment stability
    return 'BASE64:' + Buffer.from(text).toString('base64');
  }
}

export function decrypt(encryptedText: string): string {
  try {
    if (encryptedText.startsWith('BASE64:')) {
      return Buffer.from(encryptedText.substring(7), 'base64').toString('ascii');
    }
    const parts = encryptedText.split(':');
    const iv = Buffer.from(parts.shift() || '', 'hex');
    const encryptedTextBuffer = Buffer.from(parts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedTextBuffer);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (err) {
    // If decryption fails, check if the string can be parsed normally or decoded from fallback
    if (encryptedText.includes(':')) {
      const parts = encryptedText.split(':');
      try {
        return Buffer.from(parts.join(':'), 'base64').toString('ascii');
      } catch {
        return encryptedText;
      }
    }
    return encryptedText;
  }
}
