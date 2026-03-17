package com.example.playvault.service;

import com.example.playvault.model.GameModel;
import com.example.playvault.repository.GameRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;
import java.util.Optional;

@Service
public class GameService {
    @Autowired
    private GameRepository repository;

    @PersistenceContext
    private EntityManager entityManager;

    public List<GameModel> getAllGames(){
        return repository.findAll();
    }

    public GameModel addGame(GameModel game){
        if (game.getId() == null) {
            Integer maxId = (Integer) entityManager
                .createQuery("SELECT COALESCE(MAX(g.id), 0) FROM GameModel g")
                .getSingleResult();
            game.setId(maxId + 1);
        }
        return repository.save(game);
    }

    public Optional<GameModel> updateGame(Integer id, GameModel updated) {
        return repository.findById(id).map(existing -> {
            existing.setTitle(updated.getTitle());
            existing.setGenre(updated.getGenre());
            existing.setPlatform(updated.getPlatform());
            existing.setPrice(updated.getPrice());
            existing.setImageUrl(updated.getImageUrl());
            existing.setScreenshotUrls(updated.getScreenshotUrls());
            return repository.save(existing);
        });
    }

    public boolean deleteGame(Integer id) {
        if (!repository.existsById(id)) return false;
        repository.deleteById(id);
        return true;
    }
}