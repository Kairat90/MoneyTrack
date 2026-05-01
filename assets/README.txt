Добавьте сюда иконки из шаблона Expo (или свои PNG):
- icon.png (1024x1024)
- splash-icon.png
- adaptive-icon.png (1024x1024, Android)

Команда для копирования из временного проекта:
  npx create-expo-app@latest _expo_assets --template blank-typescript
  скопируйте файлы из _expo_assets/assets/ в эту папку

Без этих файлов сборка релиза может выдавать ошибку; для expo start в режиме разработки часто достаточно любых PNG с указанными именами.
