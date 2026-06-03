import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { TeamsService } from "./teams.service";
import { CommandCenterQueryDto } from "./dto/command-center-query.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";

@ApiTags("teams")
@ApiBearerAuth()
@Controller("teams")
@Roles('Admin', 'Manager')
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  @Get("workspaces")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.MS_TEAM)
  @ApiOperation({ summary: "Get all Teams workspaces (groups)" })
  @ApiResponse({ status: 200, description: "List of Teams workspaces" })
  async getWorkspaces() {
    return this.teamsService.getWorkspaces();
  }

  @Get("workspaces/:workspaceId/boards")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.MS_TEAM)
  @ApiOperation({ summary: "Get all channels (boards) for a workspace" })
  @ApiResponse({ status: 200, description: "List of channels" })
  async getBoards(@Param("workspaceId") workspaceId: string) {
    return this.teamsService.getBoards(workspaceId);
  }

  @Get("boards/:boardId/command-center")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.MS_TEAM)
  @ApiOperation({
    summary: "Get Command Center report for a channel (board)",
  })
  @ApiResponse({ status: 200, description: "Command Center report" })
  async getCommandCenterReport(
    @Param("boardId") boardId: string,
    @Query() query: CommandCenterQueryDto,
  ) {
    return this.teamsService.getCommandCenterReport(boardId, query.planId);
  }
}
