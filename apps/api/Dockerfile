# Đóng gói API. Chạy từ gốc dự án: docker build --file apps/api/Dockerfile .
FROM node:24.12.0-slim AS build
WORKDIR /app
RUN npm install --global pnpm@11.1.3

# Cài thư viện trước khi chép code, để sửa code không phải cài lại từ đầu.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/config/package.json packages/config/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile --filter "@personal-hub/api..."

COPY packages packages
COPY apps/api apps/api
RUN pnpm --filter "@personal-hub/api..." run build
# Chỉ giữ phần cần để chạy: code đã build và thư viện, không có công cụ phát triển.
# Tùy chọn này làm `deploy` dùng đúng phiên bản trong pnpm-lock.yaml. Không có nó thì pnpm tự chọn lại.
RUN pnpm --config.inject-workspace-packages=true --filter @personal-hub/api deploy --prod /out

FROM node:24.12.0-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
CMD ["node", "dist/server.js"]
