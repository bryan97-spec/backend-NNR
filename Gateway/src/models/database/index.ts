import UserEntity from './userEntity';
import RoomEntity from './roomEntity';
import RoomUserEntity from './roomUserEntity';
import HistoryEntity from './historyEntity';

import { RoomState } from './roomEntity';


UserEntity.belongsToMany(RoomEntity, {
  through: RoomUserEntity,
  foreignKey: 'user_name',
  otherKey: 'room_id',
  sourceKey: 'user_name'
});

RoomEntity.belongsToMany(UserEntity, {
  through: RoomUserEntity,
  foreignKey: 'room_id',
  otherKey: 'user_name',
  targetKey: 'user_name'
});

RoomEntity.hasMany(HistoryEntity, {
  foreignKey: 'room_id',
  sourceKey: 'id'
});

HistoryEntity.belongsTo(RoomEntity, {
  foreignKey: 'room_id',
  targetKey: 'id'
});

export { UserEntity, RoomEntity, RoomUserEntity, HistoryEntity, RoomState };
