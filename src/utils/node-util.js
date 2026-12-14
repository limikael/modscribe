export function serverListen(server, port) {
	return new Promise((resolve, reject)=>{
		server.listen(port,(err)=>{
			if (err)
				return reject(err);

			resolve();
		});
	});
}