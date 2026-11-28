# d01 bước 2 — multi-stage: biên dịch trên JDK, chỉ chép .class sang image JRE, chạy bằng user không phải root.
FROM docker.io/library/eclipse-temurin:21.0.13_9-jdk-alpine-3.24 AS build
WORKDIR /src
COPY HelloShop.java .
RUN javac -d /out HelloShop.java

FROM docker.io/library/eclipse-temurin:21.0.13_9-jre-alpine-3.24
WORKDIR /app
COPY --from=build /out/ /app/
ENV APP_VERSION=1.1
USER 10001
EXPOSE 8080
CMD ["java", "-cp", "/app", "HelloShop"]
