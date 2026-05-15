import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Account } from "./entities/account.entity";
import { CreateAccountDto } from "./dto/create-account.dto";
import { UpdateAccountDto } from "./dto/update-account.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async create(createAccountDto: CreateAccountDto): Promise<Account> {
    const account = this.accountRepository.create(createAccountDto);
    return this.accountRepository.save(account);
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search } = paginationDto;

    const query = this.accountRepository
      .createQueryBuilder("account")
      .where("account.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere("account.accountName ILIKE :search", {
        search: `%${search}%`,
      });
    }

    const [accounts, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("account.id", "ASC")
      .getManyAndCount();

    return {
      data: accounts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<Account> {
    const account = await this.accountRepository.findOne({
      where: { id, isDeleted: false },
    });
    if (!account) {
      throw new NotFoundException(`Account with ID ${id} not found`);
    }
    return account;
  }

  async update(
    id: number,
    updateAccountDto: UpdateAccountDto,
  ): Promise<Account> {
    const account = await this.findOneOrFail(id);
    Object.assign(account, updateAccountDto);
    return this.accountRepository.save(account);
  }

  async remove(id: number): Promise<void> {
    const account = await this.findOneOrFail(id);
    account.isDeleted = true;
    account.deletedAt = new Date();
    await this.accountRepository.save(account);
  }
}
