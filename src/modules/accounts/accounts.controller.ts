import { Roles } from "../../common/decorators/roles.decorator";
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
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { AccountsService } from "./accounts.service";
import { CreateAccountDto } from "./dto/create-account.dto";
import { UpdateAccountDto } from "./dto/update-account.dto";
import { AccountResponseDto } from "./dto/account-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";

@ApiTags("accounts")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("accounts")
@Roles('Admin', 'Manager')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.DESTINATION_ACCOUNTS)
  @ApiOperation({ summary: "Create a new account" })
  @ApiResponse({ status: 201, type: AccountResponseDto })
  async create(
    @Body() createAccountDto: CreateAccountDto,
  ): Promise<AccountResponseDto> {
    const account = await this.accountsService.create(createAccountDto);
    return plainToInstance(AccountResponseDto, account);
  }

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.DESTINATION_ACCOUNTS)
  @ApiOperation({ summary: "Get all accounts" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<AccountResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.accountsService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((account) =>
        plainToInstance(AccountResponseDto, account),
      ),
    };
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.DESTINATION_ACCOUNTS)
  @ApiOperation({ summary: "Get account by ID" })
  @ApiResponse({ status: 200, type: AccountResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<AccountResponseDto> {
    const account = await this.accountsService.findOneOrFail(id);
    return plainToInstance(AccountResponseDto, account);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.DESTINATION_ACCOUNTS)
  @ApiOperation({ summary: "Update an account" })
  @ApiResponse({ status: 200, type: AccountResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateAccountDto: UpdateAccountDto,
  ): Promise<AccountResponseDto> {
    const account = await this.accountsService.update(id, updateAccountDto);
    return plainToInstance(AccountResponseDto, account);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.DESTINATION_ACCOUNTS)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete an account" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.accountsService.remove(id);
  }
}
