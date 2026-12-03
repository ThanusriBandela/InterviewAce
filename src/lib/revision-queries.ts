import { queryOptions } from "@tanstack/react-query";
import { listRevisionTests, getRevisionTest } from "./revision.functions";
export const revisionListOptions = queryOptions({ queryKey: ["revision-tests"], queryFn: () => listRevisionTests() });
export const revisionTestOptions = (id: string) => queryOptions({ queryKey: ["revision-test", id], queryFn: () => getRevisionTest({ data: { id } }) });
