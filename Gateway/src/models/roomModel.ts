import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/sequelize';

interface RoomAttributes {
  id: number;
  name: string;
  created_at?: Date;
  updated_at?: Date;
}

type RoomCreationAttributes = Optional<RoomAttributes, 'id' | 'created_at' | 'updated_at'>;

class RoomModel extends Model<RoomAttributes, RoomCreationAttributes> implements RoomAttributes {
  public id!: number;
  public name!: string;
  public created_at?: Date;
  public updated_at?: Date;
}

RoomModel.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    }
  },
  {
    sequelize,
    tableName: 'rooms',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default RoomModel;
