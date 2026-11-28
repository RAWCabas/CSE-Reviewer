import { ICseRepository } from "./interface";
import { cseRepository as memoryRepo } from "./memory";
import { DynamoDbCseRepository } from "./dynamodb";

const dynamoRepo = new DynamoDbCseRepository();

export function getRepository(): ICseRepository {
  const mode = (process.env.DATA_STORE || "").toLowerCase().trim();
  if (mode === "dynamo") {
    return dynamoRepo;
  }
  return memoryRepo;
}
