FROM nginx:alpine

COPY index.html /usr/share/nginx/html/
COPY wetcom/ /usr/share/nginx/html/wetcom/
COPY imagenes/ /usr/share/nginx/html/imagenes/
COPY foxmomer/ /usr/share/nginx/html/foxmomer/

EXPOSE 80
