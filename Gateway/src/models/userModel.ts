import { DataTypes, Model, Optional } from 'sequelize';
import bcrypt from 'bcrypt';
import sequelize from '../config/sequelize';

interface UserAttributes {
  id: number;
  user_id: string;
  display_name?: string;
  password: string;
  role: 'admin' | 'player';
  created_at?: Date;
  updated_at?: Date;
}

type UserCreationAttributes = Optional<
  UserAttributes,
  'id' | 'created_at' | 'updated_at' | 'display_name' | 'role'
>;

class UserModel extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: number;
  public user_id!: string;
  public display_name?: string;
  public password!: string;
  public role!: 'admin' | 'player';
  public created_at?: Date;
  public updated_at?: Date;

  static async createUser(
    user_id: string,
    password: string,
    display_name?: string,
    role: 'admin' | 'player' = 'player'
  ): Promise<UserModel> {
    const hashedPassword = await bcrypt.hash(password, 10);
    return UserModel.create({ user_id, password: hashedPassword, display_name, role });
  }

  static async findByUserId(user_id: string): Promise<UserModel | null> {
    return UserModel.findOne({ where: { user_id } });
  }
}

UserModel.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    display_name: {
      type: DataTypes.STRING,
      allowNull: true
    },
    role: {
      type: DataTypes.ENUM('admin', 'player'),
      allowNull: false,
      defaultValue: 'player'
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false
    }
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
);

export default UserModel;
