import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../../config/sequelize';

export interface RoomConfigAttributes {
  id: number;
  name: string;
  lobby_secs: number;
  bufferred_ticks: number;
  width: number;
  height: number;
  map_number: number;
  max_players: number;
  players_count: number;
  speed: number;
  max_mins: number;
  army_grow_speed: number;
  initial_army_size: number;
  defense_rate: number;
  defense_base: number;
  background_player: number;
  created_at?: Date;
  updated_at?: Date;
}

interface RoomConfigEntityAttributes extends RoomConfigAttributes {
  room_id: number;
}

type RoomConfigCreationAttributes = Optional<
  RoomConfigEntityAttributes,
  'id' | 'created_at' | 'updated_at'
>;

class RoomConfigEntity
  extends Model<RoomConfigEntityAttributes, RoomConfigCreationAttributes>
  implements RoomConfigEntityAttributes
{
  public id!: number;
  public room_id!: number;
  public name!: string;
  public lobby_secs: number;
  public bufferred_ticks: number;
  public width!: number;
  public height!: number;
  public map_number!: number;
  public max_players!: number;
  public players_count!: number;
  public speed!: number;
  public max_mins!: number;
  public army_grow_speed!: number;
  public initial_army_size!: number;
  public defense_rate!: number;
  public defense_base!: number;
  public background_player!: number;
  public created_at?: Date;
  public updated_at?: Date;
}

RoomConfigEntity.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    lobby_secs: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30
    },
    bufferred_ticks: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 300
    },
    width: {
      type: DataTypes.INTEGER,
      defaultValue: 80
    },
    height: {
      type: DataTypes.INTEGER,
      defaultValue: 40
    },
    map_number: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    },
    max_players: {
      type: DataTypes.INTEGER,
      defaultValue: 10
    },
    players_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    speed: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    },
    max_mins: {
      type: DataTypes.INTEGER,
      defaultValue: 120
    },
    army_grow_speed: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    },
    initial_army_size: {
      type: DataTypes.INTEGER,
      defaultValue: 100
    },
    defense_rate: {
      type: DataTypes.INTEGER,
      defaultValue: 50
    },
    defense_base: {
      type: DataTypes.INTEGER,
      defaultValue: 1
    },
    background_player: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    }
  },
  {
    sequelize,
    tableName: 'room_configs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default RoomConfigEntity;
