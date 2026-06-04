import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { RbacAction } from "./rbac-action.entity";
import { RbacFeature } from "./rbac-feature.entity";

@Entity("rbac_feature_actions")
@Unique(["featureId", "actionId"])
export class RbacFeatureAction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "feature_id", type: "int" })
  featureId: number;

  @ManyToOne(() => RbacFeature, (feature) => feature.featureActions, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "feature_id" })
  feature: RbacFeature;

  @Column({ name: "action_id", type: "int" })
  actionId: number;

  @ManyToOne(() => RbacAction, { onDelete: "CASCADE" })
  @JoinColumn({ name: "action_id" })
  action: RbacAction;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
