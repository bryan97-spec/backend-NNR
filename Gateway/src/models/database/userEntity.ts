import { DataTypes, Model, Optional } from 'sequelize';
import bcrypt from 'bcrypt';
import sequelize from '../../config/sequelize';

interface UserAttributes {
  id: number;
  user_name: string;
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

class UserEntity extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: number;
  public user_name!: string;
  public display_name?: string;
  public password!: string;
  public role!: 'admin' | 'player';
  public created_at?: Date;
  public updated_at?: Date;

  static async createUser(
    user_name: string,
    password: string,
    display_name?: string,
    role: 'admin' | 'player' = 'player'
  ): Promise<UserEntity> {
    const hashedPassword = await bcrypt.hash(password, 10);
    return UserEntity.create({ user_name: user_name, password: hashedPassword, display_name, role });
  }

  static async findByUserName(user_name: string): Promise<UserEntity | null> {
    return UserEntity.findOne({ where: { user_name: user_name } });
  }
}

UserEntity.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    user_name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    display_name: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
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

export default UserEntity;
