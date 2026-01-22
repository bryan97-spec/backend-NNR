import UserModel from './userModel';
import RoomModel from './roomModel';
import RoomUserModel from './roomUserModel';
import HistoryModel from './historyModel';

import { RoomState } from './roomModel';


UserModel.belongsToMany(RoomModel, {
  through: RoomUserModel,
  foreignKey: 'user_name',
  otherKey: 'room_id',
  sourceKey: 'user_name'
});

RoomModel.belongsToMany(UserModel, {
  through: RoomUserModel,
  foreignKey: 'room_id',
  otherKey: 'user_name',
  targetKey: 'user_name'
});

RoomModel.hasMany(HistoryModel, {
  foreignKey: 'room_id',
  sourceKey: 'id'
});

HistoryModel.belongsTo(RoomModel, {
  foreignKey: 'room_id',
  targetKey: 'id'
});

export { UserModel, RoomModel, RoomUserModel, HistoryModel, RoomState };
