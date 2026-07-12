import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import crypto from 'crypto'
import { Readable } from 'stream';

const minioClient = new S3Client({
    region: 'us-east-1',
    endpoint: `http://${process.env.MINIO_ENDPOINT || 'localhost'}`,
    credentials: {
        accessKeyId: process.env.MINIO_ACCESS_KEY || '',
        secretAccessKey: process.env.MINIO_SECRET_KEY || '',
    },
    forcePathStyle: true,
});

const BUCKET_NAME = process.env.MINIO_BUCKET

export async function uploadFile(file: Buffer, fileName: string, contentType: string, folder: string = 'avatars'): Promise<string> {
    const key = `${folder}/${crypto.randomUUID()}-${fileName}`

    const command = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: file,
        ContentType: contentType,
    });

    await minioClient.send(command)

    return `/${BUCKET_NAME}/${key}`
}

export async function deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
    });

    await minioClient.send(command)
}

export async function getSignedFileUrl(key: string, expiresIn: number = 3600 * 24 * 7): Promise<string> {
    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
    });
    return getSignedUrl(minioClient, command, { expiresIn })
}



export async function getTrackStream(fileKey: string) {
    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
    });

    const response = await minioClient.send(command);
    return {
        stream: response.Body as Readable,
        contentLength: response.ContentLength || 0,
        contentType: response.ContentType || 'audio/mpeg',
        metadata: response.Metadata || {},
        lastModified: response.LastModified,
    };
}

export async function getObjectSize(fileKey: string): Promise<number> {
    const command = new HeadObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
    });

    const response = await minioClient.send(command)
    return response.ContentLength || 0
}

export async function getTrackRangeStream(fileKey: string, rangeHeader: string) {
    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: fileKey,
        Range: rangeHeader,
    });

    const response = await minioClient.send(command)
    return {
        stream: response.Body as Readable,
        contentRange: response.ContentRange || '',
        contentLength: response.ContentLength || 0,
        contentType: response.ContentType || 'audio/mpeg',
    }
}

export { minioClient }