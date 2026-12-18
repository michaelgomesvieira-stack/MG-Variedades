import webpush from 'web-push';
console.log('Generate once; save private values ONLY in Vercel Environment Variables. Do not commit.');
console.log(webpush.generateVAPIDKeys());
