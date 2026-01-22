import UserModel from './userModel';
import RoomModel from './roomModel';
import RoomUserModel from './roomUserModel';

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

export { UserModel, RoomModel, RoomUserModel };
