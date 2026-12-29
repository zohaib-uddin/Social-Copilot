import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Test upload
cloudinary.uploader.upload('https://res.cloudinary.com/dicq2j9ye/video/upload/v1780523485/reel_1_tchjzy.mp4', {
  resource_type: 'video',
  folder: 'test'
})
.then(result => {
  console.log('✅ Success:', result.secure_url);
})
.catch(error => {
  console.error('❌ Error:', error.message);
});