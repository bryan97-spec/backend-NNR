import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../../config/sequelize';
import { RoomConfigAttributes } from './roomConfigEntity';

export enum RoomState {
  notStarted = "notStarted",
  started = "started",
  ended = "ended"
}


interface RoomAttributes extends RoomConfigAttributes {
  start_time?: Date | null;
  end_time?: Date | null;
  state: RoomState;
}

type RoomCreationAttributes = Optional<RoomAttributes, 'id' | 'created_at' | 'updated_at'>;

class RoomEntity extends Model<RoomAttributes, RoomCreationAttributes> implements RoomAttributes {
  public id!: number;
  public name!: string;
  public lobby_secs: number;
  public bufferred_ticks: number;
  public start_time?: Date | null;
  public end_time?: Date | null;
  public state!: RoomState;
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

RoomEntity.init(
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
    start_time: {
      type: DataTypes.DATE,
      allowNull: true
    },
    end_time: {
      type: DataTypes.DATE,
      allowNull: true
    },
    state: {
      type: DataTypes.ENUM(...Object.values(RoomState)),
      allowNull: false,
      defaultValue: RoomState.notStarted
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
    tableName: 'rooms',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default RoomEntity;
