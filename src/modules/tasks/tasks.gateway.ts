import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Logger } from "@nestjs/common";

@WebSocketGateway({
  namespace: "/tasks",
  cors: { origin: "*" },
})
export class TasksGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TasksGateway.name);

  afterInit(server: Server) {
    this.logger.log("Tasks WebSocket Gateway initialized");
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage("joinWorkspace")
  handleJoinWorkspace(
    @ConnectedSocket() client: Socket,
    @MessageBody() workspaceId: number,
  ) {
    const room = `workspace:${workspaceId}`;
    client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);
    return { event: "joined", data: room };
  }

  @SubscribeMessage("leaveWorkspace")
  handleLeaveWorkspace(
    @ConnectedSocket() client: Socket,
    @MessageBody() workspaceId: number,
  ) {
    const room = `workspace:${workspaceId}`;
    client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);
    return { event: "left", data: room };
  }

  // Event emitters to be called from TasksService
  emitTaskCreated(workspaceId: number, task: any) {
    this.server.to(`workspace:${workspaceId}`).emit("task:created", task);
  }

  emitTaskUpdated(workspaceId: number, task: any) {
    this.server.to(`workspace:${workspaceId}`).emit("task:updated", task);
  }

  emitTaskDeleted(workspaceId: number, taskId: number) {
    this.server.to(`workspace:${workspaceId}`).emit("task:deleted", { taskId });
  }

  emitCommentAdded(workspaceId: number, taskId: number, comment: any) {
    this.server.to(`workspace:${workspaceId}`).emit("comment:added", { taskId, comment });
  }

  emitTaskMoved(workspaceId: number, taskId: number, payload: any) {
    this.logger.log(`Emitting task:moved for task ${taskId} to workspace ${workspaceId}`);
    this.server.to(`workspace:${workspaceId}`).emit("task:moved", { taskId, ...payload });
  }

  emitWorkspaceUpdated(workspaceId: number, columns: any) {
    this.logger.log(`Emitting workspace:updated to workspace ${workspaceId}`);
    this.server.to(`workspace:${workspaceId}`).emit("workspace:updated", { columns });
  }
}
