/**
 * Navigation types for workbench and tool separation
 */

import { WorkbenchType } from "@editor/types/workbench";
import { ToolId } from "@editor/types/toolId";

// Route parsing result
export interface ToolRoute {
  workbench: WorkbenchType;
  toolId: ToolId | null;
}
