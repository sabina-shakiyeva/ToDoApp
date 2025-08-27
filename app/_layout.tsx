import {
  deleteTodoAsync,
  getTodosAsync,
  initDatabase,
  insertTodoAsync,
  resetTodoPositionAsync,
  updateTodoAsync,
  updateTodoPositionAsync,
} from "@/db/db";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  PanResponder,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { FontAwesome5 } from "@expo/vector-icons";

interface TodoItem {
  id: number;
  title: string;
  content: string;
  x: number;
  y: number;
}

export default function App() {
  const [todos, setTodos] = useState<TodoItem[]>([]);

  useEffect(() => {
    initDatabase().then(loadTodos);
  }, []);

  const loadTodos = async () => {
    const data = await getTodosAsync();
    setTodos(data);
  };

  const handleAdd = async () => {
    const currentTodos = await getTodosAsync();
    if (currentTodos.length >= 10) {
      Alert.alert("Limit 10!", "Please delete one task before adding a new one.");
      return;
    }

    Alert.prompt("New Task", "Enter Title", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Continue",
        onPress: (titleInput) => {
          if (titleInput) {
            Alert.prompt("Detail", "Enter Content", [
              {
                text: "Add",
                onPress: async (contentInput) => {
                  await insertTodoAsync(
                    titleInput,
                    contentInput || "",
                    20,
                    100 + currentTodos.length * 50
                  );
                  loadTodos();
                },
              },
            ]);
          }
        },
      },
    ]);
  };

  const handleResetUI = async () => {
    await resetTodoPositionAsync();
    await loadTodos();
  };

  const handleDelete = async (id: number) => {
    await deleteTodoAsync(id);
    loadTodos();
  };

  const handleEdit = (todo: TodoItem) => {
    Alert.prompt("Edit", "New Title", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Continue",
        onPress: (newTitle) => {
          Alert.prompt("Edit Content", todo.content, [
            {
              text: "Save",
              onPress: async (newContent) => {
                await updateTodoAsync(
                  todo.id,
                  newTitle || todo.title,
                  newContent || todo.content
                );
                loadTodos();
              },
            },
          ]);
        },
      },
    ], "plain-text", todo.title);
  };

  const handlePreview = (todo: TodoItem) => {
    Alert.alert(todo.title, todo.content || "(empty)");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <Button title="Add" onPress={handleAdd} />
          <Button title="Reset UI" onPress={handleResetUI} />
        </View>

        <View style={{ flex: 1 }}>
          {todos.map((todo) => (
            <DraggableTodo
              key={todo.id}
              todo={todo}
              onPositionChange={async (x, y) => {
                await updateTodoPositionAsync(todo.id, x, y);
                setTodos((prev) =>
                  prev.map((t) => (t.id === todo.id ? { ...t, x, y } : t))
                );
              }}
              onDelete={() => handleDelete(todo.id)}
              onEdit={() => handleEdit(todo)}
              onPreview={() => handlePreview(todo)}
            />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function DraggableTodo({
  todo,
  onPositionChange,
  onDelete,
  onEdit,
  onPreview,
}: {
  todo: TodoItem;
  onPositionChange: (x: number, y: number) => void;
  onDelete: () => void;
  onEdit: () => void;
  onPreview: () => void;
}) {
  const initialPosition = useRef({ x: todo.x, y: todo.y });
  const [position, setPosition] = useState({ x: todo.x, y: todo.y });
  const [zIndex, setZIndex] = useState(1);

  useEffect(() => {
    setPosition({ x: todo.x, y: todo.y });
    initialPosition.current = { x: todo.x, y: todo.y };
  }, [todo.x, todo.y]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        initialPosition.current = position;
        setZIndex(999);
      },
      onPanResponderMove: (_, gesture) => {
        const newX = initialPosition.current.x + gesture.dx;
        const newY = initialPosition.current.y + gesture.dy;
        setPosition({ x: newX, y: newY });
      },
      onPanResponderRelease: (_, gesture) => {
        const finalX = initialPosition.current.x + gesture.dx;
        const finalY = initialPosition.current.y + gesture.dy;
        setPosition({ x: finalX, y: finalY });
        setZIndex(1);
        onPositionChange(finalX, finalY);
      },
    })
  ).current;

  return (
    <View
      {...panResponder.panHandlers}
      style={[styles.todoItem, { top: position.y, left: position.x, zIndex }]}
    >
      <TouchableOpacity onPress={onEdit} style={{ flex: 1 }}>
        <Text style={styles.title}>{todo.title}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onPreview} style={styles.iconButton}>
        <FontAwesome5 name="eye" size={18} color="blue" />
      </TouchableOpacity>
      <TouchableOpacity onPress={onDelete} style={styles.iconButton}>
        <FontAwesome5 name="trash" size={18} color="red" />
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f2f2f2", // ümumi fond
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    borderRadius: 8,
    margin: 10,
  },
  todoItem: {
    position: "absolute",
    backgroundColor: "#ffffff",
    padding: 15,
    borderRadius: 15,
    minWidth: 220,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: "#eee",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  iconButton: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
});






// import { deleteTodoAsync, getTodosAsync, initDatabase, insertTodoAsync, resetTodoPositionAsync, updateTodoAsync, updateTodoPositionAsync } from "@/db/db";
// import React, { useEffect, useRef, useState } from "react";
// import { Alert, Button, PanResponder, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";


// interface TodoItem{
//     id:number;
//     title:string;
//     content:string;
//     x:number;
//     y:number;
// }

// export default function App(){
//     const [todos,setTodos]=useState<TodoItem[]>([]);
//     const[title,setTitle]=useState('');
//     const[content,setContent]=useState('');


//     useEffect(()=>{
//         initDatabase().then(loadTodos);
//     },[]);

//     const loadTodos=async()=>{
//         const data=await getTodosAsync();
//         setTodos(data);
//     }

//    const handleAdd = async () => {
//   const currentTodos = await getTodosAsync(); // həmişə DB-dən götür
//   if (currentTodos.length >= 10) {
//     Alert.alert("Please delete one task. Because limit is 10!");
//     return;
//   }

//   Alert.prompt("New Task", "Add Title", [
//     { text: "Cancel", style: "cancel" },
//     {
//       text: "Continue",
//       onPress: (titleInput) => {
//         if (titleInput) {
//           Alert.prompt("Detail", "Add Content", [
//             {
//               text: "Add",
//               onPress: async (contentInput) => {
//                 await insertTodoAsync(
//                   titleInput,
//                   contentInput || "",
//                   20,
//                   100 + currentTodos.length * 80
//                 );
//                 loadTodos();
//               },
//             },
//           ]);
//         }
//       },
//     },
//   ]);
// };

//     const handleResetUI=async()=>{
//         await resetTodoPositionAsync();
//         await loadTodos();
//     };
//     const handleDelete=async(id:number)=>{
//         await deleteTodoAsync(id);
//         loadTodos();
//     };
//     const handleEdit=(todo:TodoItem)=>{
//         Alert.prompt("Edit","New Title",[
//             {
//                 text:"Cancel",
//                 style:"cancel"
//             },
//             {
//                 text:"Continue",
//                 onPress:(newTitle)=>{
//                     Alert.prompt("New Content",todo.content,[
//                         {
//                             text:"Save",
//                             onPress:async(newContent)=>{
//                                 await updateTodoAsync(todo.id,newTitle || todo.title,newContent || todo.content);
//                                 loadTodos();

//                             }
//                         }
//                     ])
//                 }
//             }
//         ],"plain-text",todo.title)

//     };

//     const handlePreview=(todo:TodoItem)=>{
//         Alert.alert(todo.title,todo.content||"(empty)")
//     }
//     return(
//         <SafeAreaView style={styles.container}>
//              <View  style={{ flex: 1 }}>
//             <View style={styles.topBar}>
//                 <Button title="Add" onPress={handleAdd}/>
//                 <Button title="Reset UI" onPress={handleResetUI}/>
//             </View>
//             <View   style={{ flex: 1}}>
                
//             {todos.map((todo)=>(
//                 <DraggableTodo
//                 key={todo.id}
//                 todo={todo}
//               onPositionChange={async (x, y) => {
//   await updateTodoPositionAsync(todo.id, x, y);
//   setTodos((prev) =>
//     prev.map((t) =>
//       t.id === todo.id ? { ...t, x, y } : t
//     )
//   );
// }}

//                 onDelete={()=>handleDelete(todo.id)}
//                 onEdit={()=>handleEdit(todo)}
//                 onPreview={()=>handlePreview(todo)}/>
//             ))}
        

//             </View>

//         </View>

//         </SafeAreaView>
       
//     )
// }
// function DraggableTodo({
//   todo,
//   onPositionChange,
//   onDelete,
//   onEdit,
//   onPreview
// }: {
//   todo: TodoItem;
//   onPositionChange: (x: number, y: number) => void;
//   onDelete: () => void;
//   onEdit: () => void;
//   onPreview: () => void;
// }) {

//   const initialPosition = useRef({ x: todo.x, y: todo.y });
//   const [position, setPosition] = useState({ x: todo.x, y: todo.y });

//   // DB-dən gələn dəyişiklikləri izləmək üçün
//   // useEffect(() => {
//   //   setPosition({ x: todo.x, y: todo.y });
//   // }, [todo.x, todo.y]);
//    useEffect(() => {
//     setPosition({ x: todo.x, y: todo.y });
//     initialPosition.current = { x: todo.x, y: todo.y }; // bunu əlavə et
//   }, [todo.x, todo.y]);

//   const panResponder = useRef(
//     PanResponder.create({
//       onStartShouldSetPanResponder: () => true,
//       onMoveShouldSetPanResponder: () => true,

//       onPanResponderGrant: () => {
//         // sürüşməyə başlananda mövcud mövqeyi yadda saxla
//         initialPosition.current = position;
//       },

//       onPanResponderMove: (_, gesture) => {
//         const newX = initialPosition.current.x + gesture.dx;
//         const newY = initialPosition.current.y + gesture.dy;
//         setPosition({ x: newX, y: newY });
//       },

//       onPanResponderRelease: (_, gesture) => {
//         const finalX = initialPosition.current.x + gesture.dx;
//         const finalY = initialPosition.current.y + gesture.dy;
//         setPosition({ x: finalX, y: finalY });
//         onPositionChange(finalX, finalY);
//       }
//     })
//   ).current;

//   return (
//     <View
//       {...panResponder.panHandlers}
//       style={[styles.todoItem, { top: position.y, left: position.x }]}
//     >
//       <TouchableOpacity onPress={onEdit} onLongPress={onPreview} style={{ flex: 1 }}>
//         <Text style={styles.title}>{todo.title}</Text>
//       </TouchableOpacity>
//       <TouchableOpacity onPress={onDelete}>
//         <Text style={styles.delete}>🗑️</Text>
//       </TouchableOpacity>
//     </View>
//   );
// }


// // function DraggableTodo({
// //   todo,
// //   onPositionChange,
// //   onDelete,
// //   onEdit,
// //   onPreview
// // }: {
// //   todo: TodoItem;
// //   onPositionChange: (x: number, y: number) => void;
// //   onDelete: () => void;
// //   onEdit: () => void;
// //   onPreview: () => void;
// // }) {

// //   const initialPosition = React.useRef({ x: todo.x, y: todo.y });
// // const [position, setPosition] = useState({ x: 50, y: 50 });
// // const offset = useRef({ x: 0, y: 0 });
// //   // DB-dən gələn dəyişiklikləri izləmək üçün
// //   useEffect(() => {
// //     setPosition({ x: todo.x, y: todo.y });
// //   }, [todo.x, todo.y]);

// //   const panResponder = PanResponder.create({
// //     onStartShouldSetPanResponder: () => true,
// //     onMoveShouldSetPanResponder: () => true,
// //     // onPanResponderGrant: () => {
// //     //   initialPosition.current = position;
// //     // },
// //     onPanResponderGrant: (_, gesture) => {
// //     // Barmaqla element mərkəzi arasındakı məsafəni yadda saxla
// //     // offset.current = {
// //     //   x: gesture.x0 - position.x,
// //     //   y: gesture.y0 - position.y,
// //     // };
// //      initialPosition.current = position;
// //   },
// //     onPanResponderMove: (_, gesture) => {
// //       // const newX = gesture.moveX;
// //       // const newY =gesture.moveY;
// //     //    const newX = gesture.moveX - offset.current.x;
// //     // const newY = gesture.moveY - offset.current.y;
// //     const newX = initialPosition.current.x + gesture.dx;
// //     const newY = initialPosition.current.y + gesture.dy;
// //       setPosition({ x: newX, y: newY });
// //     },
// //     onPanResponderRelease: (_, gesture) => {
// //       // const finalX =gesture.moveX;
// //       // const finalY =  gesture.moveY;
// //     //     const finalX = gesture.moveX - offset.current.x;
// //     // const finalY = gesture.moveY - offset.current.y;
// //      const finalX = initialPosition.current.x + gesture.dx;
// //     const finalY = initialPosition.current.y + gesture.dy;
// //       setPosition({ x: finalX, y: finalY });
// //       onPositionChange(finalX, finalY);
// //     }
// //   });

// //   return (
// //     <View
// //       {...panResponder.panHandlers}
// //       style={[styles.todoItem, { top: position.y, left: position.x }]}
// //     >
// //       <TouchableOpacity onPress={onEdit} onLongPress={onPreview} style={{ flex: 1 }}>
// //         <Text style={styles.title}>{todo.title}</Text>
// //       </TouchableOpacity>
// //       <TouchableOpacity onPress={onDelete}>
// //         <Text style={styles.delete}>🗑️</Text>
// //       </TouchableOpacity>
// //     </View>
// //   );
// // }


// const styles = StyleSheet.create({
//   container: { flex: 1,overflow: 'visible' },
//   topBar: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     margin: 10
//   },
//   todoItem: {
//     position: 'absolute',
//     backgroundColor: '#ccc',
//     padding: 10,
//     borderRadius: 10,
//     minWidth: 200,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 10,
//     elevation: 4,
//       zIndex: 999,
//   },
//   title: { fontSize: 16, flex: 1 },
//   delete: { fontSize: 18, color: 'red' }
// });