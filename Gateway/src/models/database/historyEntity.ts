import { DataTypes, Model } from 'sequelize';
import sequelize from '../../config/sequelize';

interface HistoryAttributes {
  room_id: number;
  start_time: Date;
  end_time: Date | null;
  winner1: string | null;
  winner2: string | null;
  winner3: string | null;
  created_at?: Date;
  updated_at?: Date;
}

class HistoryEntity extends Model<HistoryAttributes> implements HistoryAttributes {
  public room_id!: number;
  public start_time!: Date;
  public end_time!: Date | null;
  public winner1!: string | null;
  public winner2!: string | null;
  public winner3!: string | null;
  public created_at?: Date;
  public updated_at?: Date;
}

HistoryEntity.init(
  {
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true
    },
    start_time: {
      type: DataTypes.DATE,
      allowNull: false,
      primaryKey: true
    },
    end_time: {
      type: DataTypes.DATE,
      allowNull: true
    },
    winner1: {
      type: DataTypes.STRING,
      allowNull: true
    },
    winner2: {
      type: DataTypes.STRING,
      allowNull: true
    },
    winner3: {
      type: DataTypes.STRING,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'histories',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default HistoryEntity;
