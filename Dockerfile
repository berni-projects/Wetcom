FROM nginx:alpine

COPY index.html votacion.html /usr/share/nginx/html/
COPY wetcom/ /usr/share/nginx/html/wetcom/
COPY imagenes/ /usr/share/nginx/html/imagenes/

EXPOSE 80
