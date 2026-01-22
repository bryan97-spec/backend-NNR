import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/sequelize';

interface RoomAttributes {
  id: number;
  name: string;
  start_time?: Date | null;
  end_time?: Date | null;
  started?: boolean | null;
  width?: number | null;
  height?: number | null;
  map_number?: number | null;
  max_players?: number | null;
  players_count?: number | null;
  speed?: number | null;
  max_mins?: number | null;
  army_grow_speed?: number | null;
  initial_army_size?: number | null;
  defense_rate?: number | null;
  defense_base?: number | null;
  background_player?: number | null;
  created_at?: Date;
  updated_at?: Date;
}

type RoomCreationAttributes = Optional<RoomAttributes, 'id' | 'created_at' | 'updated_at'>;

class RoomModel extends Model<RoomAttributes, RoomCreationAttributes> implements RoomAttributes {
  public id!: number;
  public name!: string;
  public start_time?: Date | null;
  public end_time?: Date | null;
  public started?: boolean | null;
  public width?: number | null;
  public height?: number | null;
  public map_number?: number | null;
  public max_players?: number | null;
  public players_count?: number | null;
  public speed?: number | null;
  public max_mins?: number | null;
  public army_grow_speed?: number | null;
  public initial_army_size?: number | null;
  public defense_rate?: number | null;
  public defense_base?: number | null;
  public background_player?: number | null;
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
    },
    start_time: {
      type: DataTypes.DATE,
      allowNull: true
    },
    end_time: {
      type: DataTypes.DATE,
      allowNull: true
    },
    started: {
      type: DataTypes.BOOLEAN,
      allowNull: true
    },
    width: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    height: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    map_number: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    max_players: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    players_count: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    speed: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    max_mins: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    army_grow_speed: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    initial_army_size: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    defense_rate: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    defense_base: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    background_player: {
      type: DataTypes.INTEGER,
      allowNull: true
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
