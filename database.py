
import mysql.connector
from config import Config


def get_db_connection():

    try:

        connection = mysql.connector.connect(
            host=Config.MYSQL_HOST,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DATABASE,
            port=Config.MYSQL_PORT
        )

        return connection

    except mysql.connector.Error as error:

        print(f"[DATABASE ERROR] {error}")

        return None


def test_connection():

    connection = get_db_connection()

    if connection:

        print("[DATABASE] MySQL connected successfully!")

        connection.close()

        return True

    print("[DATABASE] Connection failed!")

    return False
