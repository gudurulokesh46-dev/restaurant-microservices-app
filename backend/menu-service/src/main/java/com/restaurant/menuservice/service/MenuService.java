package com.restaurant.menuservice.service;

import com.restaurant.menuservice.dto.MenuItemDto;
import com.restaurant.menuservice.entity.MenuItem;
import com.restaurant.menuservice.repository.MenuItemRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MenuService {

    private final MenuItemRepository menuItemRepository;

    public MenuService(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    public List<MenuItem> getAllItems() {
        return menuItemRepository.findAll();
    }

    public MenuItem getItemById(Long id) {
        return menuItemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Menu item not found with id: " + id));
    }

    public MenuItem addItem(MenuItemDto dto) {
        MenuItem item = new MenuItem(
                dto.getName(),
                dto.getDescription(),
                dto.getPrice(),
                dto.getCategory(),
                dto.isAvailable()
        );
        return menuItemRepository.save(item);
    }

    public MenuItem updateItem(Long id, MenuItemDto dto) {
        MenuItem item = getItemById(id);
        item.setName(dto.getName());
        item.setDescription(dto.getDescription());
        item.setPrice(dto.getPrice());
        item.setCategory(dto.getCategory());
        item.setAvailable(dto.isAvailable());
        return menuItemRepository.save(item);
    }

    public void deleteItem(Long id) {
        if (!menuItemRepository.existsById(id)) {
            throw new IllegalArgumentException("Menu item not found with id: " + id);
        }
        menuItemRepository.deleteById(id);
    }
}