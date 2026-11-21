import { ICseRepository } from "./interface";
import { cseRepository as memoryRepo } from "./memory";

export function getRepository(): ICseRepository {
  // Can be extended to return DynamoDBCseRepository when process.env.DATA_STORE === "dynamo"
  return memoryRepo;
}
