import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { PlatformsService } from "./platforms.service";
import { CreatePlatformDto } from "./dto/create-platform.dto";
import { UpdatePlatformDto } from "./dto/update-platform.dto";
import { PlatformResponseDto } from "./dto/platform-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { UserRole } from "../users/entities/user.entity";

@ApiTags("platforms")
@ApiBearerAuth()
@Controller("platforms")
@Roles(UserRole.ADMIN) // entire controller is Admin only
export class PlatformsController {
  constructor(private readonly platformsService: PlatformsService) {}

  @Post()
  @ApiOperation({ summary: "Create a new platform (Admin only)" })
  @ApiResponse({ status: 201, type: PlatformResponseDto })
  async create(
    @Body() createPlatformDto: CreatePlatformDto,
  ): Promise<PlatformResponseDto> {
    const platform = await this.platformsService.create(createPlatformDto);
    return plainToInstance(PlatformResponseDto, platform);
  }

  @Get()
  @ApiOperation({ summary: "Get all platforms (Admin only)" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<PlatformResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.platformsService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((platform) =>
        plainToInstance(PlatformResponseDto, platform),
      ),
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get platform by ID (Admin only)" })
  @ApiResponse({ status: 200, type: PlatformResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<PlatformResponseDto> {
    const platform = await this.platformsService.findOneOrFail(id);
    return plainToInstance(PlatformResponseDto, platform);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a platform (Admin only)" })
  @ApiResponse({ status: 200, type: PlatformResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updatePlatformDto: UpdatePlatformDto,
  ): Promise<PlatformResponseDto> {
    const platform = await this.platformsService.update(id, updatePlatformDto);
    return plainToInstance(PlatformResponseDto, platform);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a platform (Admin only)" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.platformsService.remove(id);
  }
}
