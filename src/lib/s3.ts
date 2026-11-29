import fs from "fs";
import path from "path";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getAwsRegion, getS3BucketUploads } from "@/lib/config";

export interface IS3StorageAdapter {
  putPrivateObject(key: string, body: Buffer, contentType: string): Promise<void>;
  getPrivateObject(key: string): Promise<Buffer | null>;
  deletePrivateObject(key: string): Promise<void>;
  createSignedUploadUrl(key: string, contentType: string): Promise<string>;
}

const LOCAL_S3_DIR = path.join(process.cwd(), ".data", "s3-private");

function hasAwsS3Config(): boolean {
  return Boolean(
    process.env.S3_BUCKET_UPLOADS &&
      (process.env.AWS_ACCESS_KEY_ID ||
        process.env.AWS_EXECUTION_ENV ||
        process.env.AMPLIFY_APP_ID)
  );
}

class DefaultS3StorageAdapter implements IS3StorageAdapter {
  private getClient(): S3Client {
    return new S3Client({ region: getAwsRegion() });
  }

  async putPrivateObject(
    key: string,
    body: Buffer,
    contentType: string
  ): Promise<void> {
    if (hasAwsS3Config() && !process.env.VITEST) {
      const client = this.getClient();
      await client.send(
        new PutObjectCommand({
          Bucket: getS3BucketUploads(),
          Key: key,
          Body: body,
          ContentType: contentType,
          // Never public: ServerSideEncryption AES256 in private bucket
          ServerSideEncryption: "AES256",
        })
      );
      return;
    }

    const fullPath = path.join(LOCAL_S3_DIR, key.replace(/\//g, path.sep));
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(fullPath, body);
  }

  async getPrivateObject(key: string): Promise<Buffer | null> {
    if (hasAwsS3Config() && !process.env.VITEST) {
      const client = this.getClient();
      const res = await client.send(
        new GetObjectCommand({
          Bucket: getS3BucketUploads(),
          Key: key,
        })
      );
      if (!res.Body) return null;
      const bytes = await res.Body.transformToByteArray();
      return Buffer.from(bytes);
    }

    const fullPath = path.join(LOCAL_S3_DIR, key.replace(/\//g, path.sep));
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  }

  async deletePrivateObject(key: string): Promise<void> {
    if (hasAwsS3Config() && !process.env.VITEST) {
      const client = this.getClient();
      await client.send(
        new DeleteObjectCommand({
          Bucket: getS3BucketUploads(),
          Key: key,
        })
      );
      return;
    }

    const fullPath = path.join(LOCAL_S3_DIR, key.replace(/\//g, path.sep));
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  async createSignedUploadUrl(key: string, contentType: string): Promise<string> {
    if (hasAwsS3Config() && !process.env.VITEST) {
      const client = this.getClient();
      const command = new PutObjectCommand({
        Bucket: getS3BucketUploads(),
        Key: key,
        ContentType: contentType,
      });
      return getSignedUrl(client, command, { expiresIn: 900 });
    }
    return `https://${getS3BucketUploads()}.s3.${getAwsRegion()}.amazonaws.com/${encodeURIComponent(
      key
    )}?X-Amz-Expires=900&signed=true`;
  }
}

let activeS3Adapter: IS3StorageAdapter = new DefaultS3StorageAdapter();

export function getS3Storage(): IS3StorageAdapter {
  return activeS3Adapter;
}

export function setS3StorageForTest(adapter: IS3StorageAdapter | null) {
  activeS3Adapter = adapter || new DefaultS3StorageAdapter();
}
