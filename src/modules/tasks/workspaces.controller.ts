import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, Req } from "@nestjs/common";
import { WorkspacesService } from "./workspaces.service";
import { CreateTaskWorkspaceDto } from "./dto/create-task-workspace.dto";
import { UpdateTaskWorkspaceDto } from "./dto/update-task-workspace.dto";
import { TaskWorkspaceMemberDto } from "./dto/task-workspace-member.dto";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";
import { AuthenticatedGuard } from "../auth/guards/authenticated.guard";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";

@ApiTags("Task Workspaces")
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Controller("task-workspaces")
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get workspaces (optional filter by departmentId or groupId)" })
  @ApiQuery({ name: "departmentId", required: false, type: Number })
  @ApiQuery({ name: "groupId", required: false, type: Number })
  findAll(
    @Query("departmentId") departmentId?: number,
    @Query("groupId") groupId?: number,
    @Req() req?: any
  ) {
    return this.workspacesService.findAll({ departmentId, groupId }, req.user.id);
  }

  @Get(":id")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get workspace by ID" })
  findOne(@Param("id") id: string) {
    return this.workspacesService.findOne(+id);
  }

  @Post()
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Create a new task workspace" })
  create(@Body() createDto: CreateTaskWorkspaceDto, @Req() req: any) {
    return this.workspacesService.create(createDto, req.user.id);
  }

  @Patch(":id")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Update a task workspace" })
  update(@Param("id") id: string, @Body() updateDto: UpdateTaskWorkspaceDto) {
    return this.workspacesService.update(+id, updateDto);
  }

  @Delete(":id")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Delete a task workspace" })
  remove(@Param("id") id: string) {
    return this.workspacesService.remove(+id);
  }

  @Post(":id/members")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Add members to a workspace" })
  addMembers(@Param("id") id: string, @Body() dto: TaskWorkspaceMemberDto) {
    return this.workspacesService.addMembers(+id, dto);
  }

  @Delete(":id/members/:userId")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Remove a member from a workspace" })
  removeMember(@Param("id") id: string, @Param("userId") userId: string) {
    return this.workspacesService.removeMember(+id, +userId);
  }

  @Get(":id/available-members")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get users from department/group not yet in workspace" })
  getAvailableMembers(@Param("id") id: string) {
    return this.workspacesService.getAvailableMembers(+id);
  }

  @Get(":id/labels")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get all labels of a workspace" })
  getLabels(@Param("id") id: string) {
    return this.workspacesService.getLabels(+id);
  }

  @Post(":id/labels")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Create a label for a workspace" })
  createLabel(@Param("id") id: string, @Body() body: { name: string; color: string }) {
    return this.workspacesService.createLabel(+id, body);
  }

  @Patch(":id/labels/:labelId")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Update a label" })
  updateLabel(
    @Param("id") id: string,
    @Param("labelId") labelId: string,
    @Body() body: { name?: string; color?: string }
  ) {
    return this.workspacesService.updateLabel(+id, +labelId, body);
  }

  @Delete(":id/labels/:labelId")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Delete a label" })
  removeLabel(@Param("id") id: string, @Param("labelId") labelId: string) {
    return this.workspacesService.removeLabel(+id, +labelId);
  }
}
