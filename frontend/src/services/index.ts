import { config } from "../config/site";
import { createMockServices } from "./mock";

export const services = createMockServices(config.preview);
