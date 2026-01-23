import UserEntity from './userEntity';
import RoomEntity from './roomEntity';
import RoomUserEntity from './roomUserEntity';
import HistoryEntity from './historyEntity';

import { RoomState } from './roomEntity';
import RoomConfigEntity from './roomConfigEntity';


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

RoomEntity.hasOne(RoomConfigEntity, {
  foreignKey: 'room_id',
  sourceKey: 'id',
  as: 'config'
});

// RoomConfig -> Room
RoomConfigEntity.belongsTo(RoomEntity, {
  foreignKey: 'room_id',
  targetKey: 'id',
  as: 'room'
});

HistoryEntity.belongsTo(RoomEntity, {
  foreignKey: 'room_id',
  targetKey: 'id'
});

export { UserEntity, RoomEntity, RoomConfigEntity, RoomUserEntity, HistoryEntity, RoomState };
