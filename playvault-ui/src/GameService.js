import axios from "axios";

const API_URL = "http://localhost:8081/api/games";

export const getGames = () => {
  return axios.get(`${API_URL}/getGames`);
};

export const addGame = (game) => {
  return axios.post(`${API_URL}/addGame`, game);
};