FROM public.ecr.aws/lambda/nodejs:20

WORKDIR /var/task

COPY package.json package-lock.json ./

RUN dnf install -y zip \
    && dnf clean all \
    && npm ci --omit=dev

COPY index.js ./

RUN zip -r /function.zip index.js package.json package-lock.json node_modules

CMD ["index.handler"]
