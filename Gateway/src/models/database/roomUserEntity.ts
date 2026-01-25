import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/sequelize';

interface RoomUserAttributes {
  room_id: number;
  user_name: string;
  created_at?: Date;
  updated_at?: Date;
}

class RoomUserEntity extends Model<RoomUserAttributes> implements RoomUserAttributes {
  public room_id!: number;
  public user_name!: string;
  public created_at?: Date;
  public updated_at?: Date;
}

RoomUserEntity.init(
  {
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    user_name: {
      type: DataTypes.STRING,
      allowNull: false,
      primaryKey: true
    }
  },
  {
    sequelize,
    tableName: 'room_users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default RoomUserEntity;
