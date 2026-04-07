// index.js
'use strict';

const path = require('path');
const AWS = require('@aws-sdk/client-s3');
const sharp = require('sharp');

const { S3Client, GetObjectCommand, PutObjectCommand } = AWS;
const s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-northeast-1' });
const outputBucket = process.env.OUTPUT_BUCKET;
const resizeWidth = getResizeWidth(process.env.RESIZE_WIDTH);

exports.handler = async (event) => {
    try {
        if (!outputBucket) {
            throw new Error('OUTPUT_BUCKET environment variable is required.');
        }

        const bucket = event.Records[0].s3.bucket.name;
        const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\+/g, ' '));
        const data = await s3Client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));

        const buffer = await streamToBuffer(data.Body);

        const resizedBuffer = await sharp(buffer).resize({ width: resizeWidth }).jpeg().toBuffer();

        const thumbnailKey = createThumbnailKey(key);
        await s3Client.send(new PutObjectCommand({
            Bucket: outputBucket,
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

function getResizeWidth(value) {
    const width = Number.parseInt(value ?? '100', 10);

    if (Number.isNaN(width) || width <= 0) {
        throw new Error('RESIZE_WIDTH must be a positive integer.');
    }

    return width;
}

function createThumbnailKey(key) {
    const parsed = path.posix.parse(key);
    const fileName = `${parsed.name || 'image'}-thumbnail.jpg`;

    return parsed.dir ? path.posix.join(parsed.dir, fileName) : fileName;
}
