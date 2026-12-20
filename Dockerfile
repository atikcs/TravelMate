FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY TravelMate.slnx ./
COPY TravelMate.csproj ./
COPY TravelMate.BLL/TravelMate.BLL.csproj TravelMate.BLL/
COPY TravelMate.DAL/TravelMate.DAL.csproj TravelMate.DAL/
RUN dotnet restore TravelMate.slnx

COPY . .
RUN dotnet publish TravelMate.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "TravelMate.dll"]
