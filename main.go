package main

import (
	"fmt"
	"log"
	"net/http"
)

func homeHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintf(w, "Welcome to my Go web server!")
}

func helloHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintf(w, "Hello, friend!")
}

func main() {
	mux := http.NewServeMux()

	mux.HandleFunc("/", homeHandler)
	mux.HandleFunc("/hello", helloHandler)

	port := ":8080"
	fmt.Println("Server is running smoothly on http://localhost:" + port)

	err := http.ListenAndServe(port, mux)
	if err != nil {
		log.Fatal("Server failed to start: ", err)
	}
}


/*
	import {createServer} from "node:http"
	import socketio from "socket-io"
	import express, type {Request, Response} from "express"

	export async function main():Promise<void>{
	const app = express()
	const server = createServer(app)
	const socket = socketio(server)

	const port = process.env.PORT || 8000

	app.get("/",(req:Request, res:Response)=>{
		res.json({
			name:"Rajarshi Chakraborty"
		})
	})


	server.listen(port,function(){
		console.log(`server is running to the port http://localhost:&{port}`)
	})
	}


	main().then(()=>{
	console.log("server running successfully")})
*/
