import * as SQLite from 'expo-sqlite'

let db:SQLite.SQLiteDatabase|null=null;

export const initDatabase=async () =>{
    if(!db){
        db=await SQLite.openDatabaseAsync('todos.db')

        await db.execAsync(
            `CREATE TABLE IF NOT EXISTS todos (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              title TEXT NOT NULL,
              content TEXT,
              x REAL,
              y REAL);
            `
        );
    }
};

export const insertTodoAsync=async (
    title:string,
    content:string,
    x:number,
    y:number
):Promise<void>=>{
    if(!db) return;
    await db.runAsync(
        'INSERT INTO todos (title, content, x, y) VALUES (?, ?, ?, ?);',
        [title,content,x,y]
    );
};

export const getTodosAsync=async ():Promise<any[]>=>{
    if(!db) return[];
    const result=await db.getAllAsync('SELECT * FROM todos');
    return result;

}
export const deleteTodoAsync=async (id:number):Promise<void>=>{
    if(!db) return;
    await db.runAsync('DELETE FROM todos WHERE id=?;',[id])
};

export const updateTodoAsync=async(
    id:number,
    title:string,
    content:string
):Promise<void>=>{
    if(!db) return;
    await db.runAsync('UPDATE todos SET title=?,content=? WHERE id=?;',[
        title,
        content,
        id,
    ]);
};

export const updateTodoPositionAsync=async(
    id:number,
    x:number,
    y:number
):Promise<void>=>{
    if(!db)return;
    await db.runAsync('UPDATE todos SET x=?,y=? WHERE id=?;',[x,y,id]);
};
const getDb = async (): Promise<SQLite.SQLiteDatabase> => {
  if (!db) {
    db = await SQLite.openDatabaseAsync("todos.db");
  }
  return db;
};
// export const resetTodoPositionAsync=async():Promise<void>=>{
//     if(!db) return;
//     const todos=await getTodosAsync();
//     for(let i=0;i<todos.length;i++){
//         await updateTodoPositionAsync(todos[i].id,20,100+i*80)
//     }
// };

// db.ts
// export const resetTodoPositionAsync = async (): Promise<void> => {
//   const database = await getDb();
//   await database.runAsync(`UPDATE todos SET x = 20, y = (id * 80 + 100)`);
// };

export const resetTodoPositionAsync = async (): Promise<void> => {
  const todos = await getTodosAsync();
  for (let i = 0; i < todos.length; i++) {
    const todo = todos[i];
    await updateTodoPositionAsync(todo.id, 20, 100 + i * 50);
  }
};
