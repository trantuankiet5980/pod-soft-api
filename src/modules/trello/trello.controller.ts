import { Roles } from "../../common/decorators/roles.decorator";
import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiBearerAuth } from "@nestjs/swagger";
import { Response } from "express";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { TrelloService } from "./trello.service";

@ApiTags("Trello")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("trello")
@Roles('Admin', 'Manager')
export class TrelloController {
  constructor(private readonly trelloService: TrelloService) {}

  @Get("workspaces")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get all Trello workspaces" })
  async getWorkspaces() {
    return this.trelloService.fetchWorkspaces();
  }

  @Get("boards")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get all Trello boards" })
  async getAllBoards() {
    return this.trelloService.fetchAllBoards();
  }

  @Get("workspaces/:workspaceId/boards")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get boards by workspace" })
  @ApiParam({
    name: "workspaceId",
    description: "Trello workspace (organization) ID",
  })
  async getBoardsByWorkspace(@Param("workspaceId") workspaceId: string) {
    return this.trelloService.fetchBoardsByWorkspace(workspaceId);
  }

  @Get("boards/:boardId")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get board detail with lists, cards, and members" })
  @ApiParam({ name: "boardId", description: "Trello board ID" })
  async getBoardDetail(@Param("boardId") boardId: string) {
    return this.trelloService.fetchBoardDetail(boardId);
  }

  @Get("boards/:boardId/report")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get board monitoring report" })
  @ApiParam({ name: "boardId", description: "Trello board ID" })
  async getBoardReport(@Param("boardId") boardId: string) {
    return this.trelloService.fetchBoardReport(boardId);
  }

  @Get("boards/:boardId/command-center")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get command center report for operations" })
  @ApiParam({ name: "boardId", description: "Trello board ID" })
  async getCommandCenterReport(@Param("boardId") boardId: string) {
    return this.trelloService.fetchCommandCenterReport(boardId);
  }

  @Get("cards/:cardId")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get card details" })
  @ApiParam({ name: "cardId", description: "Trello card ID" })
  async getCardDetails(@Param("cardId") cardId: string) {
    return this.trelloService.fetchCardDetails(cardId);
  }

  @Get("cards/:cardId/actions")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Get card actions/activity history" })
  @ApiParam({ name: "cardId", description: "Trello card ID" })
  async getCardActions(@Param("cardId") cardId: string) {
    return this.trelloService.fetchCardActions(cardId);
  }

  @Get("image-proxy")
  @RequireAdminPermission(AdminModule.OPERATION_CENTER, SystemAction.VIEW, SystemFeature.TRELLO)
  @ApiOperation({ summary: "Proxy Trello images with authentication" })
  @ApiQuery({ name: "url", description: "The Trello image URL to proxy" })
  async proxyImage(@Query("url") url: string, @Res() res: Response) {
    if (!url) {
      throw new HttpException("Missing url parameter", HttpStatus.BAD_REQUEST);
    }

    const result = await this.trelloService.proxyImage(url);

    res.set("Content-Type", result.contentType);
    res.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
    res.set("Access-Control-Allow-Origin", "*");
    res.send(result.buffer);
  }
}
