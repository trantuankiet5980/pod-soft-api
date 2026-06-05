import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";
import { Employee } from "../entities/employee.entity";

export class EmployeeResponseDto extends Employee {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  id: string;
}
