import express from 'express'
import mysql from 'mysql2/promise'


const db =  mysql.createPool({
  host: "localhost",
  user: "root",
  database: "exzamen4",
  password: "1234"
});


const app = express()

app.get('/orders' , async(req,res)=>{

const {status , user_id} = req.query
const statuses = ['new' , 'paid' , 'shipped','done', 'cancelled']


if(status &&  !statuses.includes(status))
    return res.status(400).json({error: 'Значение параметра status недопустимо'})

if(user_id &&  !/^\d+$/.test(user_id))
    return res.status(400).json({error: 'Значение параметра user_id недопустимо'})


try{

const [rows] = await db.query(
`SELECT orders.id  AS order_id,
TRIM(CONCAT_WS(' ' , users.last_name, users.first_name, NULLIF(users.middle_name ,''))) AS customer,
CASE orders.status
WHEN 'new' THEN 'Новый'  
WHEN 'paid' THEN 'Оплачен'
WHEN 'shipped' THEN 'Отправлен'
WHEN 'done' THEN 'Завершён'
WHEN 'cancelled' THEN 'Отменён'
END AS status,
DATE_FORMAT(orders.created_at , '%d.%m.%Y') AS created_at,
CONCAT('г. ' ,users.city  , ', ул. ' ,users.street  , ', д. ' , users.house , IF( users.flat > '' , CONCAT(', кв. ' ,users.flat ), '')) AS address ,
COUNT(order_items.id) AS items_count,
CONCAT(CAST(SUM(order_items.quantity * products.price) AS DECIMAL(10,2)), '') AS total,
JSON_ARRAYAGG(
JSON_OBJECT(
'title' ,  products.title, 'quantity' ,  order_items.quantity , 'price' , CONCAT(CAST(products.price AS DECIMAL(10,2)), '')
)

) AS items
FROM orders 
JOIN users ON users.id = orders.user_id
JOIN order_items ON orders.id = order_items.order_id
JOIN products ON products.id = order_items.product_id
WHERE (? IS NULL OR orders.status= ?) AND (? IS NULL OR orders.user_id= ?) 
GROUP BY orders.id , users.last_name, users.first_name, users.middle_name , orders.status,orders.created_at,
users.city  , users.street  , users.house , users.flat 
ORDER BY orders.id ;
` ,
[status ?? null ,status ?? null , user_id ?? null , user_id ?? null]

)
// меняем расположение данных в массиве в верном порядке по заданию 

res.status(200).json(rows.map(r => ({
            ...r,
            items: (typeof r.items === 'string' ? JSON.parse(r.items) : r.items)
                .map(it => ({ title: it.title, quantity: it.quantity, price: it.price }))
        })));


}catch(error){
    console.log(error)
    return res.status(500).json({error: 'недоступна база данных'})
}

})

app.listen(3000, function(){ console.log("Сервер запущен по адресу http://localhost:3000")});

















// const app = express()

// const pool = mysql.createPool({
//   host: "localhost",
//   user: "root",
//   database: "exzamen4",
//   password: "dasha1604"
// });


// app.get('/orders', async (req, res)=>{


// const {status, user_id} = req.query

// const statuses = ['new', 'paid', 'shipped' , 'done' , 'cancelled']

// if(status && !statuses.includes(status))
//     return res.status(400).json({error : 'Неверное значение параметра status'})

// if(user_id && !/^\d+$/.test(user_id))
//     return res.status(400).json({error : 'Неверное значение параметра user_id'})

// try{

// const [rows] = await pool.query(
//     `
//     SELECT o.id AS order_id,
// TRIM(CONCAT_WS(' ', u.last_name, u.first_name, NULLIF(u.middle_name, ''))) AS customer,
// CASE o.status
// WHEN 'new' THEN 'Новый'
// WHEN 'paid' THEN 'Оплачен'
// WHEN 'shipped' THEN 'Отправлен'
// WHEN 'done' THEN 'Завершён'
// WHEN 'cancelled' THEN 'Отменён'
// END AS status , 
// DATE_FORMAT(o.created_at , '%d.%m.%Y' ) AS created_at,
// CONCAT('г. ', u.city , ', ул. ' , u.street , ', д. ', u.house , IF(u.flat >'' , CONCAT( ', кв ', u.flat), '' )) AS address,
// COUNT(i.id) AS items_count ,
// CONCAT(CAST(SUM(i.quantity * p.price) AS DECIMAL(10,2)), '') AS total,
// JSON_ARRAYAGG(
// JSON_OBJECT( 'title', p.title , 'quantity',  i.quantity, 'price' , CONCAT(CAST(p.price AS DECIMAL(10,2)),''))
// ) AS items
// FROM orders o
// JOIN users u ON u.id = o.user_id
// JOIN order_items i ON i.order_id = o.id
// JOIN products p ON p.id = i.product_id
// WHERE(? IS NULL or o.status =?) AND (? IS NULL or o.user_id =?) 
// GROUP BY o.id, u.last_name, u.first_name, u.middle_name, o.status, o.created_at, 
//  u.city , u.street ,u.house ,u.flat
// ORDER BY o.id;
    
//     `,
// [status ?? null ,status ?? null , user_id ?? null, user_id ?? null]

// )
// res.json(rows)

// }catch(err){
//     console.log(err)
//   return  res.status(500).json({error: 'Ошибки на сервере'})
// }

// })



// app.listen(3000, function(){ console.log("Сервер запущен по адресу http://localhost:3000")});









