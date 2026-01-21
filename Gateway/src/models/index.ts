import UserModel from './userModel';
import RoomModel from './roomModel';
import RoomUserModel from './roomUserModel';

UserModel.belongsToMany(RoomModel, {
  through: RoomUserModel,
  foreignKey: 'user_id',
  otherKey: 'room_id'
});

RoomModel.belongsToMany(UserModel, {
  through: RoomUserModel,
  foreignKey: 'room_id',
  otherKey: 'user_id'
});

export { UserModel, RoomModel, RoomUserModel };
