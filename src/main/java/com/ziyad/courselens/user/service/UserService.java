package com.ziyad.courselens.user.service;

import com.ziyad.courselens.common.exception.ResourceNotFoundException;
import com.ziyad.courselens.common.mapper.CourselensMapper;
import com.ziyad.courselens.user.dto.UpdateProgramRequest;
import com.ziyad.courselens.user.dto.UpdateTrackRequest;
import com.ziyad.courselens.user.dto.UserProfileResponse;
import com.ziyad.courselens.user.entity.User;
import com.ziyad.courselens.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final CourselensMapper mapper;


    public User loadUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    public User getCurrentUser() {
        return (User) SecurityContextHolder.getContext()
                .getAuthentication()
                .getPrincipal();

    }

    public UserProfileResponse updateTrack(UpdateTrackRequest request) {

        User user = getCurrentUser();

        user.setTrack(request.getTrack());

        userRepository.save(user);
        return mapper.toUserProfileResponse(user);
    }

    public UserProfileResponse updateProgram(UpdateProgramRequest request) {

        User user = getCurrentUser();

        user.setProgram(request.getProgram());

        userRepository.save(user);
        return mapper.toUserProfileResponse(user);
    }
}