FROM nginx:alpine

COPY index.html estilo.css juegos.js /usr/share/nginx/html/
COPY imagenes/ /usr/share/nginx/html/imagenes/

EXPOSE 80
