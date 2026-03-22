// index.js
'use strict';

const AWS = require('@aws-sdk/client-s3');
const sharp = require('sharp');

const { S3Client, GetObjectCommand, PutObjectCommand } = AWS;
const s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-northeast-1' });

exports.handler = async (event) => {
    try {
        const bucket = event.Records[0].s3.bucket.name;
        const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
        const data = await s3Client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));

        const buffer = await streamToBuffer(data.Body);

        // sharpでリサイズ
        const resizedBuffer = await sharp(buffer).resize(100).toBuffer();

        const thumbnailKey = key.split('.')[0] + '-thumbnail.jpg';
        await s3Client.send(new PutObjectCommand({
            Bucket: 'img-files-resize-57959', // 出力バケット名に変更
            Key: thumbnailKey,
            Body: resizedBuffer,
            ContentType: 'image/jpeg',
        }));

        console.log('Successfully resized image:', thumbnailKey);

    } catch (err) {
        console.error(err);
        throw err;
    }
};

// S3ストリーム → Buffer に変換
const streamToBuffer = async (stream) => {
    return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', chunk => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
    });
};