package com.example.playvault.controller;

import com.example.playvault.model.GameModel;
import com.example.playvault.service.GameService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/games")
@CrossOrigin(origins = "http://localhost:3000")
public class GameController {
    @Autowired
    private GameService service;

    @GetMapping("/getGames")
    public List<GameModel> getGames() {
        return service.getAllGames();
    }

    @PostMapping("/addGame")
    public GameModel addGame(@RequestBody GameModel game) {
        return service.addGame(game);
    }

    @PutMapping("/updateGame/{id}")
    public ResponseEntity<GameModel> updateGame(@PathVariable Integer id, @RequestBody GameModel game) {
        return service.updateGame(id, game)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/deleteGame/{id}")
    public ResponseEntity<Void> deleteGame(@PathVariable Integer id) {
        boolean deleted = service.deleteGame(id);
        return deleted ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
